// @flow
import React from 'react';
import {action, observable} from 'mobx';
import {observer} from 'mobx-react';
import {withToolbar} from 'sulu-admin-bundle/containers';
import {Loader} from 'sulu-admin-bundle/components';
import {Requester, resourceRouteRegistry} from 'sulu-admin-bundle/services';
import {translate} from 'sulu-admin-bundle/utils';
import type {ViewProps} from 'sulu-admin-bundle/containers';
import {Card, CardAction, Empty, Fact, Facts, StateBadge} from '../../components/Card';
import PagePath from '../../components/PagePath';
import Transcript from '../../components/Transcript';
import layout from '../../components/detail.scss';
import {formatDate, label} from '../../utils/format';
import styles from './handoff.scss';

const RESOURCE_KEY = 'site_assistant_handoffs';
const CONVERSATION_KEY = 'site_assistant_conversations';

// One case handed to the team: what the visitor needs, how to reach them, and moving it along.
@observer
class Handoff extends React.Component<ViewProps> {
    @observable handoff: ?Object = undefined;
    @observable conversation: ?Object = undefined;
    @observable failed: boolean = false;
    @observable saving: ?string = undefined;
    @observable error: ?string = undefined;
    showSuccess = observable.box(false);

    componentDidMount() {
        Requester.get(this.url())
            .then(action((handoff) => {
                this.handoff = handoff;
                this.loadConversation(handoff.conversationId);
            }))
            .catch(action(() => {
                this.failed = true;
            }));
    }

    // The transcript, for whoever may read conversations; without that permission it stays out.
    loadConversation(id: ?number) {
        if (!id || !this.props.router.route.options.conversationView) {
            return;
        }
        Requester.get(resourceRouteRegistry.getUrl('detail', CONVERSATION_KEY, {id}))
            .then(action((conversation) => {
                this.conversation = conversation;
            }))
            .catch(() => {});
    }

    url(parameters: Object = {}): string {
        return resourceRouteRegistry.getUrl('detail', RESOURCE_KEY, {id: this.props.router.attributes.id, ...parameters});
    }

    @action move = (moveAction: string) => {
        this.saving = moveAction;
        this.error = undefined;
        Requester.put(this.url({action: moveAction}), {})
            .then(action((handoff) => {
                this.handoff = handoff;
                this.saving = undefined;
                this.showSuccess.set(true);
            }))
            .catch(action((response) => {
                this.saving = undefined;
                this.error = translate('sulu_admin.unexpected_error');
                if (response && typeof response.json === 'function') {
                    response.json().then(action((data) => {
                        this.error = data.message || this.error;
                    }));
                }
            }));
    };

    openConversation = () => {
        const {router} = this.props;
        router.navigate(router.route.options.conversationView, {id: this.handoff?.conversationId});
    };

    render() {
        const {conversation, handoff, failed} = this;
        const {router} = this.props;

        if (failed) {
            return <Empty>{translate('sulu_admin.unexpected_error')}</Empty>;
        }
        if (!handoff) {
            return <Loader />;
        }

        const canReadConversation = !!router.route.options.conversationView;
        const hasContact = handoff.contactName || handoff.contactEmail || handoff.contactPhone;

        return (
            <div className={layout.page}>
                <header className={layout.header}>
                    <p className={layout.eyebrow}>{translate('odiseo_site_assistant.case')}</p>
                    <h1 className={layout.title}>
                        <span className={styles.reference}>{handoff.reference}</span>
                        <StateBadge state={handoff.state}>{label('handoff_state', handoff.state)}</StateBadge>
                    </h1>
                    <p className={layout.subtitle}>
                        <span>{label('handoff_topic', handoff.topic)}</span>
                        <span>{formatDate(handoff.createdAt)}</span>
                        {handoff.page && <PagePath path={handoff.page} />}
                    </p>
                </header>

                <div className={layout.columns}>
                    <div className={layout.main}>
                        <Card title={translate('odiseo_site_assistant.summary')}>
                            <p className={layout.text}>{handoff.summary}</p>
                        </Card>

                        {canReadConversation &&
                            <Card
                                action={handoff.conversationId &&
                                    <CardAction onClick={this.openConversation}>
                                        {translate('odiseo_site_assistant.open_conversation')}
                                    </CardAction>
                                }
                                flush={true}
                                title={translate('odiseo_site_assistant.transcript')}
                            >
                                {!handoff.conversationId
                                    ? <div className={styles.padded}><Empty>{translate('odiseo_site_assistant.no_conversation')}</Empty></div>
                                    : conversation
                                        ? <Transcript entries={conversation.transcript} />
                                        : <div className={styles.padded}><Loader /></div>
                                }
                            </Card>
                        }
                    </div>

                    <aside className={layout.aside}>
                        <Card title={translate('odiseo_site_assistant.contact')}>
                            {!hasContact
                                ? <Empty>{translate('odiseo_site_assistant.no_contact')}</Empty>
                                : (
                                    <Facts>
                                        <Fact label={translate('odiseo_site_assistant.contact_name')}>{handoff.contactName}</Fact>
                                        <Fact label={translate('odiseo_site_assistant.contact_email')}>
                                            {handoff.contactEmail &&
                                                <a href={`mailto:${handoff.contactEmail}?subject=${encodeURIComponent(handoff.reference)}`}>
                                                    {handoff.contactEmail}
                                                </a>
                                            }
                                        </Fact>
                                        <Fact label={translate('odiseo_site_assistant.contact_phone')}>
                                            {handoff.contactPhone &&
                                                <a href={`tel:${handoff.contactPhone.replace(/[^\d+]/g, '')}`}>{handoff.contactPhone}</a>
                                            }
                                        </Fact>
                                    </Facts>
                                )
                            }
                        </Card>

                        <Card title={translate('odiseo_site_assistant.case_status')}>
                            <Facts>
                                <Fact label={translate('odiseo_site_assistant.topic')}>{label('handoff_topic', handoff.topic)}</Fact>
                                <Fact label={translate('odiseo_site_assistant.path')}>
                                    {handoff.path ? label('handoff_path', handoff.path) : translate('odiseo_site_assistant.no_path')}
                                </Fact>
                                <Fact label={translate('odiseo_site_assistant.notified')}>{formatDate(handoff.notifiedAt)}</Fact>
                                <Fact label={translate('odiseo_site_assistant.created')}>{formatDate(handoff.createdAt)}</Fact>
                                <Fact label={translate('odiseo_site_assistant.last_activity')}>{formatDate(handoff.updatedAt)}</Fact>
                            </Facts>
                        </Card>

                        <Card title={translate('odiseo_site_assistant.came_from')}>
                            <Facts>
                                <Fact label={translate('odiseo_site_assistant.last_page')}>
                                    {handoff.page && <PagePath path={handoff.page} />}
                                </Fact>
                                <Fact label={translate('odiseo_site_assistant.language')}>{handoff.locale}</Fact>
                                <Fact label={translate('odiseo_site_assistant.webspace')}>{handoff.webspaceKey}</Fact>
                            </Facts>
                        </Card>
                    </aside>
                </div>
            </div>
        );
    }
}

const ACTION_ICONS = {take: 'su-user', resolve: 'su-check', reopen: 'su-sync'};

export default withToolbar(Handoff, function() {
    const {router} = this.props;
    const items = [];

    if (router.route.options.canEdit && this.handoff) {
        for (const moveAction of this.handoff.actions) {
            items.push({
                disabled: !!this.saving,
                icon: ACTION_ICONS[moveAction],
                label: translate(`odiseo_site_assistant.handoff_action.${moveAction}`),
                loading: this.saving === moveAction,
                onClick: () => this.move(moveAction),
                type: 'button',
            });
        }
    }

    return {
        backButton: {
            onClick: () => router.restore(router.route.options.backView),
        },
        errors: this.error ? [this.error] : [],
        items,
        showSuccess: this.showSuccess,
    };
});
