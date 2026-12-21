// @flow
import React from 'react';
import {action, observable} from 'mobx';
import {observer} from 'mobx-react';
import {withToolbar} from 'sulu-admin-bundle/containers';
import {Dialog, Loader} from 'sulu-admin-bundle/components';
import {Requester, resourceRouteRegistry} from 'sulu-admin-bundle/services';
import {translate} from 'sulu-admin-bundle/utils';
import type {ViewProps} from 'sulu-admin-bundle/containers';
import {Card, Empty, Fact, Facts, StateBadge} from '../../components/Card';
import PagePath from '../../components/PagePath';
import Transcript from '../../components/Transcript';
import layout from '../../components/detail.scss';
import {formatDate, formatNumber, formatUsd, label} from '../../utils/format';

const RESOURCE_KEY = 'site_assistant_conversations';

// One conversation as the visitor saw it: their messages, the assistant's replies and what it
// looked up or showed on the way, with the cases it opened and what it remembers.
@observer
class Conversation extends React.Component<ViewProps> {
    @observable conversation: ?Object = undefined;
    @observable failed: boolean = false;
    @observable deleting: boolean = false;
    @observable confirmDelete: boolean = false;

    componentDidMount() {
        Requester.get(this.url())
            .then(action((conversation) => {
                this.conversation = conversation;
            }))
            .catch(action(() => {
                this.failed = true;
            }));
    }

    url(): string {
        return resourceRouteRegistry.getUrl('detail', RESOURCE_KEY, {id: this.props.router.attributes.id});
    }

    @action requestDelete = () => {
        this.confirmDelete = true;
    };

    @action cancelDelete = () => {
        this.confirmDelete = false;
    };

    @action delete = () => {
        const {router} = this.props;
        this.deleting = true;
        Requester.delete(this.url()).then(() => router.restore(router.route.options.backView));
    };

    openHandoff = (id: number) => {
        const {router} = this.props;
        router.navigate(router.route.options.handoffView, {id});
    };

    render() {
        const {conversation, failed} = this;
        const {router} = this.props;

        if (failed) {
            return <Empty>{translate('sulu_admin.unexpected_error')}</Empty>;
        }
        if (!conversation) {
            return <Loader />;
        }

        return (
            <div className={layout.page}>
                <header className={layout.header}>
                    <p className={layout.eyebrow}>{translate('odiseo_site_assistant.conversation')}</p>
                    <h1 className={layout.title}>
                        {conversation.firstMessage || translate('odiseo_site_assistant.conversation')}
                    </h1>
                    <p className={layout.subtitle}>
                        <span>{formatDate(conversation.createdAt)}</span>
                        {conversation.locale && <span>{conversation.locale.toUpperCase()}</span>}
                        {conversation.lastPage && <PagePath path={conversation.lastPage} />}
                    </p>
                </header>

                <div className={layout.columns}>
                    <div className={layout.main}>
                        <Card flush={true} title={translate('odiseo_site_assistant.transcript')}>
                            <Transcript entries={conversation.transcript} />
                        </Card>
                    </div>

                    <aside className={layout.aside}>
                        {conversation.handoffs.length > 0 &&
                            <Card flush={true} title={translate('odiseo_site_assistant.handoffs')}>
                                <ul className={layout.list}>
                                    {conversation.handoffs.map((handoff) => (
                                        <li key={handoff.id}>
                                            <button
                                                className={layout.listItem}
                                                disabled={!router.route.options.handoffView}
                                                onClick={() => this.openHandoff(handoff.id)}
                                                type="button"
                                            >
                                                <span className={layout.listRow}>
                                                    <span className={layout.reference}>{handoff.reference}</span>
                                                    <StateBadge state={handoff.state}>{label('handoff_state', handoff.state)}</StateBadge>
                                                </span>
                                                <span className={layout.secondary}>
                                                    {label('handoff_topic', handoff.topic)}
                                                    {handoff.path && ` · ${label('handoff_path', handoff.path)}`}
                                                </span>
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </Card>
                        }

                        <Card title={translate('odiseo_site_assistant.section.general')}>
                            <Facts>
                                <Fact label={translate('odiseo_site_assistant.started')}>{formatDate(conversation.createdAt)}</Fact>
                                <Fact label={translate('odiseo_site_assistant.last_activity')}>{formatDate(conversation.updatedAt)}</Fact>
                                <Fact label={translate('odiseo_site_assistant.last_page')}>
                                    {conversation.lastPage && <PagePath path={conversation.lastPage} />}
                                </Fact>
                                <Fact label={translate('odiseo_site_assistant.messages')}>{String(conversation.turnCount)}</Fact>
                                <Fact label={translate('odiseo_site_assistant.contact_opened')}>{formatDate(conversation.contactOpenedAt)}</Fact>
                                <Fact label={translate('odiseo_site_assistant.webspace')}>{conversation.webspaceKey}</Fact>
                            </Facts>
                        </Card>

                        <Card title={translate('odiseo_site_assistant.usage')}>
                            <Facts>
                                <Fact label={translate('odiseo_site_assistant.spend')}>{formatUsd(conversation.spend.usd, 4)}</Fact>
                                <Fact label={translate('odiseo_site_assistant.tokens')}>
                                    {`${formatNumber(conversation.spend.inputTokens)} / ${formatNumber(conversation.spend.outputTokens)}`}
                                </Fact>
                                <Fact label={translate('odiseo_site_assistant.models')}>
                                    {conversation.models.length > 0 && conversation.models.map((model) => <div key={model}>{model}</div>)}
                                </Fact>
                            </Facts>
                        </Card>

                        <Card title={translate('odiseo_site_assistant.memory')}>
                            {conversation.memory.length === 0
                                ? <Empty>{translate('odiseo_site_assistant.no_memory')}</Empty>
                                : (
                                    <Facts>
                                        {conversation.memory.map((fact) => (
                                            <Fact key={fact.key} label={fact.key.replace(/[_-]/g, ' ')}>{fact.value}</Fact>
                                        ))}
                                    </Facts>
                                )
                            }
                        </Card>
                    </aside>
                </div>

                <Dialog
                    cancelText={translate('sulu_admin.cancel')}
                    confirmLoading={this.deleting}
                    confirmText={translate('sulu_admin.ok')}
                    onCancel={this.cancelDelete}
                    onConfirm={this.delete}
                    open={this.confirmDelete}
                    title={translate('sulu_admin.delete_warning_title')}
                >
                    {translate('odiseo_site_assistant.delete_conversation_warning')}
                </Dialog>
            </div>
        );
    }
}

export default withToolbar(Conversation, function() {
    const {router} = this.props;
    const items = [];

    if (router.route.options.canDelete) {
        items.push({
            disabled: !this.conversation,
            icon: 'su-trash-alt',
            label: translate('sulu_admin.delete'),
            onClick: this.requestDelete,
            type: 'button',
        });
    }

    return {
        backButton: {
            onClick: () => router.restore(router.route.options.backView),
        },
        items,
    };
});
